using AutoMapper;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Application.Extensions;
using MQHealth.Server.Domain.Entities;
using MQHealth.Server.Domain.Enums;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.MedicalDevices.Commands;

public class UpdateDevice
{
    public class Command : IRequest<Result<MedicalDeviceDetailDto>>
    {
        public Guid Id { get; set; }
        public Guid HospitalId { get; set; }
        public Guid? PatientProfileId { get; set; }
        public string? Name { get; set; }
        public DeviceType? DeviceType { get; set; }
        public bool? IsActive { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.Id)
                .NotEmpty()
                .WithMessage("Device ID is required.");

            RuleFor(x => x.HospitalId)
                .NotEmpty()
                .WithMessage("Hospital ID is required.");

            RuleFor(x => x.Name)
                .MaximumLength(200)
                .WithMessage("Device Name must not exceed 200 characters.")
                .When(x => !string.IsNullOrEmpty(x.Name));

            RuleFor(x => x.DeviceType)
                .IsValidEnum(typeof(DeviceType))
                .When(x => x.DeviceType.HasValue);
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

            // Get device
            var device = await _dbContext.MedicalDevices
                .Include(x => x.PatientProfile)
                .FirstOrDefaultAsync(x => x.Id == request.Id && x.HospitalId == request.HospitalId, cancellationToken);

            if (device == null)
            {
                return Result<MedicalDeviceDetailDto>.Failure(
                                    ApiErrorCode.NotFound,
                                    "Device not found in this hospital.");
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

            // Update properties
            if (!string.IsNullOrEmpty(request.Name))
            {
                device.Name = request.Name.Trim();
            }

            if (request.DeviceType.HasValue)
            {
                device.DeviceType = request.DeviceType.Value;
            }

            if (request.PatientProfileId != null)
            {
                device.PatientProfileId = request.PatientProfileId == Guid.Empty ? null : request.PatientProfileId;
            }

            if (request.IsActive.HasValue)
            {
                device.IsActive = request.IsActive.Value;
            }

            device.UpdatedAt = DateTime.UtcNow;

            _dbContext.MedicalDevices.Update(device);
            await _dbContext.SaveChangesAsync(cancellationToken);

            var result = _mapper.Map<MedicalDeviceDetailDto>(device);
            return Result<MedicalDeviceDetailDto>.Success(result);
        }
    }
}
