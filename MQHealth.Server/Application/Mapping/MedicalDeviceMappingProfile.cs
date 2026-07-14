using AutoMapper;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;

namespace MQHealth.Server.Application.Mapping;

public class MedicalDeviceMappingProfile : Profile
{
    public MedicalDeviceMappingProfile()
    {
        CreateMap<MedicalDevice, MedicalDeviceDto>();

        CreateMap<MedicalDevice, MedicalDeviceDetailDto>()
            .ForMember(dest => dest.PatientName, 
                opt => opt.MapFrom(src => src.PatientProfile != null && src.PatientProfile.User != null ? src.PatientProfile.User.FirstName + " " + src.PatientProfile.User.LastName : null))
            .ForMember(dest => dest.HealthMetricReadingsCount,
                opt => opt.MapFrom(src => src.HealthMetricReadings != null ? src.HealthMetricReadings.Count : 0));
    }
}
