using FluentValidation;

namespace MQHealth.Server.Application.Extensions;

public static class GeneralExtensions
{
    /// <summary>
    /// Validates that a nullable enum has a valid enum value if it has a value.
    /// Works reliably with nullable struct enums.
    /// </summary>
    /// <param name="ruleBuilder">The rule builder</param>
    /// <param name="enumTypeName">The name of the enum type for error messages</param>
    public static IRuleBuilderOptions<T, TEnum?> IsValidEnum<T, TEnum>(
        this IRuleBuilder<T, TEnum?> ruleBuilder,
        Type type)
        where TEnum : struct, Enum
    {
        return ruleBuilder
            .Must(value =>
            {
                // If value is null, it's valid (for nullable fields)
                if (!value.HasValue)
                    return true;

                // Check if the value is a defined enum value
                return Enum.IsDefined(type, value.Value);
            })
            .WithMessage($"{{PropertyName}} must be a valid {type.Name} value.");
    }
    //doesnt work, will get back at it again later
}

