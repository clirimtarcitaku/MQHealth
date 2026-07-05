using FluentValidation;
using MediatR;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Infrastructure.Persistance;

namespace MQHealth.Server.Features.Hospitals.Queries;

public class GetHospitalsLookup
{
    public class Query : IRequest<HospitalLookupResponseDto>
    {
        public string? Search { get; set; }
        public int PageIndex { get; set; } = 0;
        public int PageSize { get; set; } = 20;
    }

    public class QueryHandler(AppDbContext context) : IRequestHandler<Query, HospitalLookupResponseDto>
    {
        private readonly AppDbContext _context = context;
        public Task<HospitalLookupResponseDto> Handle(Query request, CancellationToken cancellationToken)
        {
            var hospitals = _context.Hospitals.Where(x => x.IsActive);

            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var searchTerm = request.Search.ToLower().Trim();
                hospitals = hospitals.Where(x => 
                    x.Name.ToLower().Contains(searchTerm) || 
                    x.Code.ToLower().Contains(searchTerm));
            }

            // Get total count before pagination
            int totalCount = hospitals.Count();

            // Apply pagination
            var skip = request.PageIndex * request.PageSize;
            var hospitalList = hospitals
                .OrderBy(x => x.Name)
                .Skip(skip)
                .Take(request.PageSize)
                .Select(x => new HospitalLookupDto
                {
                    Id = x.Id,
                    Name = x.Name,
                    Code = x.Code
                })
                .ToList();

            // Extract unique hospital names from ALL filtered hospitals (not just paginated results)
            var allFilteredHospitals = _context.Hospitals.Where(x => x.IsActive);
            if (!string.IsNullOrWhiteSpace(request.Search))
            {
                var searchTerm = request.Search.ToLower().Trim();
                allFilteredHospitals = allFilteredHospitals.Where(x => 
                    x.Name.ToLower().Contains(searchTerm) || 
                    x.Code.ToLower().Contains(searchTerm));
            }

            var availableNames = allFilteredHospitals
                .Select(x => x.Name)
                .Distinct()
                .OrderBy(x => x)
                .ToList();

            var response = new HospitalLookupResponseDto
            {
                Hospitals = hospitalList,
                AvailableNames = availableNames,
                TotalCount = totalCount
            };

            return Task.FromResult(response);
        }
    }
}
