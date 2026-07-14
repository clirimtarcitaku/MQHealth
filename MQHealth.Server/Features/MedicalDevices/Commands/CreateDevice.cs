using AutoMapper;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.MedicalDevices.Commands;

public class CreateDevice
{
    public class Command : IRequest<Result<MedicalDeviceDetailDto>>
    {
        public Guid HospitalId { get; set; }
        public Guid? PatientProfileId { get; set; }
        public required string DeviceIdentifier { get; set; }
        public string? Name { get; set; }
        public DeviceType DeviceType { get; set; }
        public bool IsActive { get; set; } = true;
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.HospitalId)
                .NotEmpty()
                .WithMessage("Hospital ID is required.");

            RuleFor(x => x.DeviceIdentifier)
                .NotEmpty()
                .WithMessage("Device Identifier is required.")
                .MaximumLength(100)
                .WithMessage("Device Identifier must not exceed 100 characters.");

            RuleFor(x => x.Name)
                .MaximumLength(200)
                .WithMessage("Device Name must not exceed 200 characters.")
                .When(x => !string.IsNullOrEmpty(x.Name));

            RuleFor(x => x.DeviceType)
                .IsInEnum()
                .WithMessage("Device Type must be a valid enum value.");
        }
    }

    public class CommandHandler(AppDbContext dbContext, IMapper mapper)
        : IRequestHandler<Command, Result<MedicalDeviceDetailDto>>
    {
        private readonly AppDbContext _dbContext = dbContext;
        private readonly IMapper _mapper = mapper;

        public async Task<Result<MedicalDeviceDetailDto>> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            // Verify hospital exists
            var hospitalExists = await _dbContext.Hospitals
                .AnyAsync(x => x.Id == request.HospitalId && x.IsActive, cancellationToken);

            if (!hospitalExists)
            {
                return Result<MedicalDeviceDetailDto>.Failure(
                                    ApiErrorCode.NotFound,
                                    "Hospital not found or is inactive.");
            }

            // Verify patient exists if provided
            if (request.PatientProfileId.HasValue && request.PatientProfileId != Guid.Empty)
            {
                var patientExists = await _dbContext.PatientProfiles
                    .AnyAsync(x => x.Id == request.PatientProfileId, cancellationToken);

                if (!patientExists)
                {
                    return Result<MedicalDeviceDetailDto>.Failure(
                                            ApiErrorCode.NotFound,
                                            "Patient not found.");
                }
            }

            // Check if device identifier already exists in hospital
            var deviceExists = await _dbContext.MedicalDevices
                .AnyAsync(x => x.HospitalId == request.HospitalId &&
                               x.DeviceIdentifier == request.DeviceIdentifier,
                    cancellationToken);

            if (deviceExists)
            {
                return Result<MedicalDeviceDetailDto>.Failure(
                                    ApiErrorCode.BadRequest,
                                    "A device with this identifier already exists in this hospital.");
            }

            var device = new MedicalDevice
            {
                Id = Guid.NewGuid(),
                HospitalId = request.HospitalId,
                PatientProfileId = request.PatientProfileId == Guid.Empty ? null : request.PatientProfileId,
                DeviceIdentifier = request.DeviceIdentifier.Trim(),
                Name = request.Name?.Trim(),
                DeviceType = request.DeviceType,
                IsActive = request.IsActive,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            _dbContext.MedicalDevices.Add(device);
            await _dbContext.SaveChangesAsync(cancellationToken);

            // Reload with related data for mapping
            device = await _dbContext.MedicalDevices
                .Include(x => x.PatientProfile)
                .ThenInclude(x => x.User)
                .FirstOrDefaultAsync(x => x.Id == device.Id, cancellationToken)
                ?? device;

            var result = _mapper.Map<MedicalDeviceDetailDto>(device);
            return Result<MedicalDeviceDetailDto>.Success(result);
        }
    }
}
