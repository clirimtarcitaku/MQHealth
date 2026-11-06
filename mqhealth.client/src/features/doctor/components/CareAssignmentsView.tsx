import { useNavigate, useParams } from "react-router-dom";
import { useDoctorAssignments } from "../services/doctorQueries";
import CareAssignmentsTable from "./CareAssignmentsTable";
import CareAssignmentDetail from "./CareAssignmentDetail";
import QueryErrorToast from "../../../shared/components/QueryErrorToast";

import doctorDashboardStyles from "../styles/doctor-dashboard.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(doctorDashboardStyles);

interface Props {
    activeOnly: boolean;
}

/**
 * The assignment list, or one assignment's detail when its id is in the URL
 * (/doctor/current/:assignmentId), so the detail can be bookmarked and the
 * back button returns to the list.
 */
export default function CareAssignmentsView({ activeOnly }: Props) {
    const navigate = useNavigate();
    const { assignmentId } = useParams();
    const assignmentsQuery = useDoctorAssignments(activeOnly);
    const assignments = assignmentsQuery.data ?? [];

    const selected = assignmentId
        ? assignments.find((a) => a.id === assignmentId)
        : undefined;

    if (selected) {
        return (
            <CareAssignmentDetail
                key={selected.id}
                assignment={selected}
                onBack={() => navigate("..", { relative: "path" })}
            />
        );
    }

    return (
        <div className={cx("doctor-card")}>
            <CareAssignmentsTable
                data={assignments}
                isLoading={assignmentsQuery.isPending}
                onSelect={(assignment) => navigate(assignment.id)}
            />
            <QueryErrorToast error={assignmentsQuery.error} />
        </div>
    );
}
