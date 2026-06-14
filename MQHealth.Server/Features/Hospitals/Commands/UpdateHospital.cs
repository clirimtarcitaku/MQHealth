using AutoMapper;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Hospitals.Commands;

public class UpdateHospital
{
    public class Command : IRequest<Result<HospitalDetailDto>>
    {
        public Guid Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Code { get; set; } = string.Empty;
        public string? Address { get; set; }
        public string? City { get; set; }
        public string? Country { get; set; }
        public string? PhoneNumber { get; set; }
        public string? Email { get; set; }
        public bool IsActive { get; set; } = true;
        public bool IsConfigurationUpdate { get; set; }
        public CreateHospital.ConfigurationCommand? Configuration { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.Id)
                .NotEmpty()
                .WithMessage("Hospital id is required.");

            RuleFor(x => x.Name)
                .NotEmpty()
                .WithMessage("Hospital name is required.");

            RuleFor(x => x.Code)
                .NotEmpty()
                .WithMessage("Hospital code is required.");

            RuleFor(x => x.Email)
                .EmailAddress()
                .When(x => !string.IsNullOrWhiteSpace(x.Email))
                .WithMessage("Invalid email format.");
        }
    }

    public class CommandHandler(AppDbContext dbContext, IMapper mapper)
        : IRequestHandler<Command, Result<HospitalDetailDto>>
    {
        private readonly AppDbContext _dbContext = dbContext;
        private readonly IMapper _mapper = mapper;

        public async Task<Result<HospitalDetailDto>> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            var hospital = await _dbContext.Hospitals
                .Include(x => x.Configuration)
                .FirstOrDefaultAsync(
                    x => x.Id == request.Id,
                    cancellationToken);

            if (hospital is null)
            {
                return Result<HospitalDetailDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Hospital not found.");
            }

            if (request.IsConfigurationUpdate && !hospital.IsActive)
            {
                return Result<HospitalDetailDto>.Failure(
                    ApiErrorCode.ValidationError,
                    "Cannot edit configuration for an inactive hospital. Activate the hospital first.");
            }

            if (request.IsConfigurationUpdate && request.Configuration is null)
            {
                return Result<HospitalDetailDto>.Failure(
                    ApiErrorCode.ValidationError,
                    "Hospital configuration is required.");
            }

            if (string.IsNullOrWhiteSpace(request.Name))
            {
                return Result<HospitalDetailDto>.Failure(
                    ApiErrorCode.ValidationError,
                    "Hospital name is required.");
            }

            if (string.IsNullOrWhiteSpace(request.Code))
            {
                return Result<HospitalDetailDto>.Failure(
                    ApiErrorCode.ValidationError,
                    "Hospital code is required.");
            }

            var code = request.Code.Trim();

            var codeExists = await _dbContext.Hospitals
                .AnyAsync(
                    x => x.Id != request.Id && x.Code == code,
                    cancellationToken);

            if (codeExists)
            {
                return Result<HospitalDetailDto>.Failure(
                    ApiErrorCode.Conflict,
                    "A hospital with this code already exists.");
            }

            var now = DateTime.UtcNow;

            hospital.Name = request.Name.Trim();
            hospital.Code = code;
            hospital.Address = request.Address;
            hospital.City = request.City;
            hospital.Country = request.Country;
            hospital.PhoneNumber = request.PhoneNumber;
            hospital.Email = request.Email;
            hospital.IsActive = request.IsActive;
            hospital.UpdatedAt = now;

            if (request.Configuration is not null)
            {
                hospital.Configuration ??= new Domain.Entities.HospitalConfiguration
                {
                    Id = Guid.NewGuid(),
                    HospitalId = hospital.Id,
                    CreatedAt = now
                };

                hospital.Configuration.AllowSelfRegistration =
                    request.Configuration.AllowSelfRegistration;

                hospital.Configuration.RequireAdminApproval =
                    request.Configuration.RequireAdminApproval;

                hospital.Configuration.IsPubliclyVisible =
                    request.Configuration.IsPubliclyVisible;

                hospital.Configuration.AllowPatientDoctorSelectionRequest =
                    request.Configuration.AllowPatientDoctorSelectionRequest;

                hospital.Configuration.NumberOfRooms =
                    request.Configuration.NumberOfRooms;

                hospital.Configuration.NumberOfFloors =
                    request.Configuration.NumberOfFloors;

                hospital.Configuration.BedCapacity =
                    request.Configuration.BedCapacity;

                hospital.Configuration.FacilityType =
                    request.Configuration.FacilityType;

                hospital.Configuration.WebsiteUrl =
                    request.Configuration.WebsiteUrl;

                hospital.Configuration.LogoUrl =
                    request.Configuration.LogoUrl;

                hospital.Configuration.PrimaryColor =
                    request.Configuration.PrimaryColor;

                hospital.Configuration.SecondaryColor =
                    request.Configuration.SecondaryColor;

                hospital.Configuration.WorkingHours =
                    request.Configuration.WorkingHours;

                hospital.Configuration.EmergencyContactNumber =
                    request.Configuration.EmergencyContactNumber;

                hospital.Configuration.Description =
                    request.Configuration.Description;

                hospital.Configuration.TermsAndConditionsUrl =
                    request.Configuration.TermsAndConditionsUrl;

                hospital.Configuration.PrivacyPolicyUrl =
                    request.Configuration.PrivacyPolicyUrl;

                hospital.Configuration.UpdatedAt = now;
            }

            await _dbContext.SaveChangesAsync(cancellationToken);

            return Result<HospitalDetailDto>.Success(
                _mapper.Map<HospitalDetailDto>(hospital));
        }
    }
}