import { Gender } from "../types/patient.types";

export interface PatientProfileFormValues {
    dateOfBirth: string;
    gender: string;
    emergencyContactName: string;
    emergencyContactPhone: string;
}

interface PatientProfileFieldsProps {
    values: PatientProfileFormValues;
    onChange: (field: keyof PatientProfileFormValues, value: string) => void;
    disabled?: boolean;
}

/**
 * Patient-specific profile inputs, shared by onboarding and the profile modal.
 */
export default function PatientProfileFields({
    values,
    onChange,
    disabled,
}: PatientProfileFieldsProps) {
    const today = new Date().toISOString().slice(0, 10);

    return (
        <>
            <div className="form-group">
                <label htmlFor="patient-dob">Date of birth</label>

                <input
                    id="patient-dob"
                    type="date"
                    value={values.dateOfBirth}
                    max={today}
                    onChange={(e) => onChange("dateOfBirth", e.target.value)}
                    disabled={disabled}
                    required
                />
            </div>

            <div className="form-group">
                <label htmlFor="patient-gender">Gender</label>

                <select
                    id="patient-gender"
                    value={values.gender}
                    onChange={(e) => onChange("gender", e.target.value)}
                    disabled={disabled}
                    required
                >
                    <option value="">Select gender</option>
                    <option value={Gender.Male}>Male</option>
                    <option value={Gender.Female}>Female</option>
                    <option value={Gender.Other}>Other</option>
                </select>
            </div>

            <div className="form-group">
                <label htmlFor="patient-ec-name">Emergency contact name</label>

                <input
                    id="patient-ec-name"
                    value={values.emergencyContactName}
                    onChange={(e) =>
                        onChange("emergencyContactName", e.target.value)
                    }
                    placeholder="Full name"
                    disabled={disabled}
                    required
                />
            </div>

            <div className="form-group">
                <label htmlFor="patient-ec-phone">Emergency contact phone</label>

                <input
                    id="patient-ec-phone"
                    type="tel"
                    value={values.emergencyContactPhone}
                    onChange={(e) =>
                        onChange("emergencyContactPhone", e.target.value)
                    }
                    placeholder="Phone number"
                    disabled={disabled}
                    required
                />
            </div>
        </>
    );
}
