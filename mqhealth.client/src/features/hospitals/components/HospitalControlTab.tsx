import HospitalsTable from "../../hospitals/components/HospitalsTable";

import "../../users/styles/users.css";
import "../../hospitals/styles/hospitals.css";

export default function HospitalControlTab() {
    return (
        <div>
            <div className="section-header">
                <div>
                    <h3>Hospital Control</h3>

                    <p>
                        Manage hospitals, hospital configuration, and rooms.
                    </p>
                </div>
            </div>

            <HospitalsTable />
        </div>
    );
}