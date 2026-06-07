import UsersTable from "../../users/components/UsersTable";

export default function UserControlTab() {
    return (
        <div>
            <div className="section-header">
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