namespace MQHealth.Server.Domain.Entities;

public interface IEntity<T>
{
    T Id { get; set; }
}
