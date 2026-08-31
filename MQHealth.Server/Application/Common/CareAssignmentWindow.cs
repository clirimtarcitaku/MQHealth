using System.Linq.Expressions;

namespace MQHealth.Server.Application.Common;

/// <summary>
/// A single (patient, hospital) interval during which a doctor had an
/// active care assignment for that patient.
/// </summary>
public readonly record struct CareAssignmentWindow(
    Guid PatientProfileId,
    Guid HospitalId,
    DateTime AssignedAt,
    DateTime? EndedAt);

/// <summary>
/// Builds a flat, index-friendly WHERE predicate ("in window A OR in
/// window B OR ...") instead of a correlated EXISTS subquery, for entities
/// that expose PatientProfileId, HospitalId, and MeasuredAtUtc (e.g.
/// PatientHealthMetric, PatientHealthState). The window list is expected
/// to be small (one doctor's own care assignments), so this is cheaper
/// than joining/correlating against the doctor's assignment table for
/// every row of a much larger readings table.
/// </summary>
public static class CareAssignmentWindowPredicateBuilder
{
    public static Expression<Func<T, bool>> Build<T>(
        IReadOnlyList<CareAssignmentWindow> windows)
    {
        var parameter = Expression.Parameter(typeof(T), "x");

        var patientProperty = Expression.Property(parameter, "PatientProfileId");
        var hospitalProperty = Expression.Property(parameter, "HospitalId");
        var measuredAtProperty = Expression.Property(parameter, "MeasuredAtUtc");

        Expression body = Expression.Constant(false);

        foreach (var window in windows)
        {
            var afterStart = Expression.GreaterThanOrEqual(
                measuredAtProperty,
                Expression.Constant(window.AssignedAt));

            Expression beforeEnd = window.EndedAt.HasValue
                ? Expression.LessThanOrEqual(
                    measuredAtProperty,
                    Expression.Constant(window.EndedAt.Value))
                : Expression.Constant(true);

            var windowMatch = Expression.AndAlso(
                Expression.AndAlso(
                    Expression.Equal(patientProperty, Expression.Constant(window.PatientProfileId)),
                    Expression.Equal(hospitalProperty, Expression.Constant(window.HospitalId))),
                Expression.AndAlso(afterStart, beforeEnd));

            body = Expression.OrElse(body, windowMatch);
        }

        return Expression.Lambda<Func<T, bool>>(body, parameter);
    }
}
