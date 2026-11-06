using AutoMapper;
using FluentValidation;
using MediatR;
using Microsoft.EntityFrameworkCore;
using MQHealth.Server.Application.Common;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Rooms.Commands;

public class UpdateRoom
{
    public class Command : IRequest<Result<RoomDto>>
    {
        public Guid HospitalId { get; set; }
        public Guid RoomId { get; set; }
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

            RuleFor(x => x.RoomId)
                .NotEmpty()
                .WithMessage("Room id is required.");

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
                    "Cannot update rooms for an inactive hospital. Activate the hospital first.");
            }

            var room = await _dbContext.Rooms
                .FirstOrDefaultAsync(
                    x => x.Id == request.RoomId &&
                         x.HospitalId == request.HospitalId,
                    cancellationToken);

            if (room is null)
            {
                return Result<RoomDto>.Failure(
                    ApiErrorCode.NotFound,
                    "Room not found.");
            }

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

            var roomNumber = request.RoomNumber.Trim();

            var roomExists = await _dbContext.Rooms
                .AnyAsync(
                    x => x.Id != request.RoomId &&
                         x.HospitalId == request.HospitalId &&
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

            room.PatientProfileId = request.PatientProfileId;
            room.RoomNumber = roomNumber;
            room.FloorNumber = request.FloorNumber;
            room.Department = request.Department;
            room.RoomType = request.RoomType;
            room.Capacity = request.Capacity;
            room.IsActive = request.IsActive;
            room.UpdatedAt = DateTime.UtcNow;

            await _dbContext.SaveChangesAsync(cancellationToken);

            return Result<RoomDto>.Success(
                _mapper.Map<RoomDto>(room));
        }
    }
}