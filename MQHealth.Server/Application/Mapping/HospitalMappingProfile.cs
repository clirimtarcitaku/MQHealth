using AutoMapper;
using MQHealth.Server.Application.DTOs;
using MQHealth.Server.Domain.Entities;

namespace MQHealth.Server.Application.Mapping;

public class HospitalMappingProfile : Profile
{
    public HospitalMappingProfile()
    {
        CreateMap<Hospital, HospitalListDto>();
        CreateMap<Hospital, HospitalDetailDto>();
        CreateMap<HospitalConfiguration, HospitalConfigurationDto>();
        CreateMap<Room, RoomDto>();
    }
}