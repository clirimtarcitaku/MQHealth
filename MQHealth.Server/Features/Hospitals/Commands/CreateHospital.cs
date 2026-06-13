using AutoMapper;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Hospitals.Commands;

public class CreateHospital
{
    public class Command : IRequest<Result<HospitalDetailDto>>
    {
        public string Name { get; set; } = string.Empty;
        public string Code { get; set; } = string.Empty;
        public string? Address { get; set; }
        public string? City { get; set; }
        public string? Country { get; set; }
        public string? PhoneNumber { get; set; }
        public string? Email { get; set; }
        public bool IsActive { get; set; } = true;
        public ConfigurationCommand? Configuration { get; set; }
    }

    public class ConfigurationCommand
    {
        public bool AllowSelfRegistration { get; set; } = true;
        public bool RequireAdminApproval { get; set; } = true;
        public bool IsPubliclyVisible { get; set; } = true;
        public bool AllowPatientDoctorSelectionRequest { get; set; }
        public int NumberOfRooms { get; set; }
        public int NumberOfFloors { get; set; }
        public int BedCapacity { get; set; }
        public string? FacilityType { get; set; }
        public string? WebsiteUrl { get; set; }
        public string? LogoUrl { get; set; }
        public string? PrimaryColor { get; set; }
        public string? SecondaryColor { get; set; }
        public string? WorkingHours { get; set; }
        public string? EmergencyContactNumber { get; set; }
        public string? Description { get; set; }
        public string? TermsAndConditionsUrl { get; set; }
        public string? PrivacyPolicyUrl { get; set; }
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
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
            if (string.IsNullOrWhiteSpace(request.Name))
                return Result<HospitalDetailDto>.Failure(ApiErrorCode.ValidationError, "Hospital name is required.");

            if (string.IsNullOrWhiteSpace(request.Code))
                return Result<HospitalDetailDto>.Failure(ApiErrorCode.ValidationError, "Hospital code is required.");

            var code = request.Code.Trim();

            var codeExists = await _dbContext.Hospitals
                .AnyAsync(x => x.Code == code, cancellationToken);

            if (codeExists)
            {
                return Result<HospitalDetailDto>.Failure(
                    ApiErrorCode.Conflict,
                    "A hospital with this code already exists.");
            }

            var now = DateTime.UtcNow;

            var hospital = new Domain.Entities.Hospital
            {
                Id = Guid.NewGuid(),
                Name = request.Name.Trim(),
                Code = code,
                Address = request.Address,
                City = request.City,
                Country = request.Country,
                PhoneNumber = request.PhoneNumber,
                Email = request.Email,
                IsActive = request.IsActive,
                CreatedAt = now,
                UpdatedAt = now
            };

            if (request.Configuration is not null)
            {
                hospital.Configuration = new Domain.Entities.HospitalConfiguration
                {
                    Id = Guid.NewGuid(),
                    HospitalId = hospital.Id,
                    AllowSelfRegistration = request.Configuration.AllowSelfRegistration,
                    RequireAdminApproval = request.Configuration.RequireAdminApproval,
                    IsPubliclyVisible = request.Configuration.IsPubliclyVisible,
                    AllowPatientDoctorSelectionRequest = request.Configuration.AllowPatientDoctorSelectionRequest,
                    NumberOfRooms = request.Configuration.NumberOfRooms,
                    NumberOfFloors = request.Configuration.NumberOfFloors,
                    BedCapacity = request.Configuration.BedCapacity,
                    FacilityType = request.Configuration.FacilityType,
                    WebsiteUrl = request.Configuration.WebsiteUrl,
                    LogoUrl = request.Configuration.LogoUrl,
                    PrimaryColor = request.Configuration.PrimaryColor,
                    SecondaryColor = request.Configuration.SecondaryColor,
                    WorkingHours = request.Configuration.WorkingHours,
                    EmergencyContactNumber = request.Configuration.EmergencyContactNumber,
                    Description = request.Configuration.Description,
                    TermsAndConditionsUrl = request.Configuration.TermsAndConditionsUrl,
                    PrivacyPolicyUrl = request.Configuration.PrivacyPolicyUrl,
                    CreatedAt = now,
                    UpdatedAt = now
                };
            }

            _dbContext.Hospitals.Add(hospital);
            await _dbContext.SaveChangesAsync(cancellationToken);

            return Result<HospitalDetailDto>.Success(
                _mapper.Map<HospitalDetailDto>(hospital));
        }
    }
}