export interface DoctorProfileFormValues {
    specialty: string;
    licenseNumber: string;
    biography: string;
}

interface DoctorProfileFieldsProps {
    values: DoctorProfileFormValues;
    onChange: (field: keyof DoctorProfileFormValues, value: string) => void;
    disabled?: boolean;
}

/**
 * Doctor-specific profile inputs, shared by onboarding and the profile modal.
 */
export default function DoctorProfileFields({
    values,
    onChange,
    disabled,
}: DoctorProfileFieldsProps) {
    return (
        <>
            <div className="form-group">
                <label htmlFor="doctor-specialty">Specialty</label>

                <input
                    id="doctor-specialty"
                    value={values.specialty}
                    onChange={(e) => onChange("specialty", e.target.value)}
                    placeholder="Example: Cardiology"
                    maxLength={150}
                    disabled={disabled}
                    required
                />
            </div>

            <div className="form-group">
                <label htmlFor="doctor-license">License number</label>

                <input
                    id="doctor-license"
                    value={values.licenseNumber}
                    onChange={(e) => onChange("licenseNumber", e.target.value)}
                    placeholder="Enter your medical license number"
                    maxLength={100}
                    disabled={disabled}
                    required
                />
            </div>

            <div className="form-group">
                <label htmlFor="doctor-biography">Biography</label>

                <textarea
                    id="doctor-biography"
                    value={values.biography}
                    onChange={(e) => onChange("biography", e.target.value)}
                    placeholder="Short professional biography"
                    maxLength={1000}
                    rows={4}
                    disabled={disabled}
                />
            </div>
        </>
    );
}
