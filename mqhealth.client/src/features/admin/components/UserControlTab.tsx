import UsersTable from "../../users/components/UsersTable";

import adminStyles from "../styles/admin.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(adminStyles);

export default function UserControlTab() {
    return (
        <div>
            <div className={cx("section-header")}>
                <div>
                    <h3>User Control</h3>

                    <p>
                        View users, filter accounts, and manage approvals.
                    </p>
                </div>
            </div>

            <UsersTable />
        </div>
    );
}