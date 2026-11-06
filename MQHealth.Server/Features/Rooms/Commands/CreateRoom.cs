using AutoMapper;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Rooms.Commands;

public class CreateRoom
{
    public class Command : IRequest<Result<RoomDto>>
    {
        public Guid HospitalId { get; set; }
        public Guid? PatientProfileId { get; set; }
        public string RoomNumber { get; set; } = string.Empty;
        public int? FloorNumber { get; set; }
        public string? Department { get; set; }
        public string? RoomType { get; set; }
        public int Capacity { get; set; } = 1;
        public bool IsActive { get; set; } = true;
    }

    public class CommandValidator : AbstractValidator<Command>
    {
        public CommandValidator()
        {
            RuleFor(x => x.HospitalId)
                .NotEmpty()
                .WithMessage("Hospital id is required.");

            RuleFor(x => x.RoomNumber)
                .NotEmpty()
                .WithMessage("Room number is required.");

            RuleFor(x => x.Capacity)
                .GreaterThan(0)
                .WithMessage("Room capacity must be greater than zero.");
        }
    }

    public class CommandHandler(
        AppDbContext dbContext,
        IMapper mapper)
        : IRequestHandler<Command, Result<RoomDto>>
    {
        private readonly AppDbContext _dbContext = dbContext;
        private readonly IMapper _mapper = mapper;

        public async Task<Result<RoomDto>> Handle(
            Command request,
            CancellationToken cancellationToken)
        {
            if (string.IsNullOrWhiteSpace(request.RoomNumber))
            {
                return Result<RoomDto>.Failure(
                    ApiErrorCode.ValidationError,
                    "Room number is required.");
            }

            if (request.Capacity <= 0)
            {
                return Result<RoomDto>.Failure(
                    ApiErrorCode.ValidationError,
                    "Room capacity must be greater than zero.");
            }

            var hospital = await _dbContext.Hospitals
                .AsNoTracking()
                .FirstOrDefaultAsync(
                    x => x.Id == request.HospitalId,
                    cancellationToken);

            if (hospital is null)
            {
                return Result<RoomDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Hospital not found.");
            }

            if (!hospital.IsActive)
            {
                return Result<RoomDto>.Failure(
                    ApiErrorCode.ValidationError,
                    "Cannot create rooms for an inactive hospital. Activate the hospital first.");
            }

            var roomNumber = request.RoomNumber.Trim();

            var roomExists = await _dbContext.Rooms
                .AnyAsync(
                    x => x.HospitalId == request.HospitalId &&
                         x.RoomNumber.ToLower() == roomNumber.ToLower(),
                    cancellationToken);

            if (roomExists)
            {
                return Result<RoomDto>.Failure(
                    ApiErrorCode.Conflict,
                    "A room with this number already exists in this hospital.");
            }

            if (request.PatientProfileId.HasValue)
            {
                var patientInHospital = await _dbContext.PatientProfiles
                    .AnyAsync(
                        x => x.Id == request.PatientProfileId.Value &&
                             x.User.HospitalMemberships.Any(m => m.HospitalId == request.HospitalId),
                        cancellationToken);

                if (!patientInHospital)
                {
                    return Result<RoomDto>.Failure(
                        ApiErrorCode.NotFound,
                        "Patient not found in this hospital.");
                }
            }

            var now = DateTime.UtcNow;

            var room = new Domain.Entities.Room
            {
                Id = Guid.NewGuid(),
                HospitalId = request.HospitalId,
                PatientProfileId = request.PatientProfileId,
                RoomNumber = roomNumber,
                FloorNumber = request.FloorNumber,
                Department = request.Department,
                RoomType = request.RoomType,
                Capacity = request.Capacity,
                IsActive = request.IsActive,
                CreatedAt = now,
                UpdatedAt = now
            };

            _dbContext.Rooms.Add(room);

            await _dbContext.SaveChangesAsync(cancellationToken);

            return Result<RoomDto>.Success(
                _mapper.Map<RoomDto>(room));
        }
    }
}