export interface Room {
    id: string;
    hospitalId: string;
    patientProfileId?: string | null;
    roomNumber: string;
    floorNumber?: number | null;
    department?: string | null;
    roomType?: string | null;
    capacity: number;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface CreateRoomRequest {
    patientProfileId?: string | null;
    roomNumber: string;
    floorNumber?: number | null;
    department?: string | null;
    roomType?: string | null;
    capacity: number;
    isActive: boolean;
}

export interface UpdateRoomRequest extends CreateRoomRequest { }

export interface GetRoomsParams {
    search?: string;
    department?: string;
    isActive?: boolean;
    isOccupied?: boolean;
    sortBy?: string;
    sortDirection?: "asc" | "desc";
    pageIndex?: number;
    pageSize?: number;
}

export interface RoomOwner {
    id: string;
    name: string;
    isActive: boolean;
}

export interface RoomMutationResponse<TData> {
    success: boolean;
    message: string;
    data?: TData;
    code?: number;
    errors?: string[];
}