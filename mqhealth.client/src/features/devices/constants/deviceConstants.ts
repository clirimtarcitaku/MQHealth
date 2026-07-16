import { DeviceTypeEnum } from "../types/device.types";

export interface DeviceTypeOption {
    value: DeviceTypeEnum;
    label: string;
}

export const DEVICE_TYPE_OPTIONS: DeviceTypeOption[] = [
    { value: DeviceTypeEnum.GenericSensor, label: "Generic Sensor" },
    { value: DeviceTypeEnum.SmartWatch, label: "Smart Watch" },
    { value: DeviceTypeEnum.Thermometer, label: "Thermometer" },
    { value: DeviceTypeEnum.HeartRateSensor, label: "Heart Rate Sensor" },
    { value: DeviceTypeEnum.PulseOximeter, label: "Pulse Oximeter" },
    { value: DeviceTypeEnum.BloodPressureMonitor, label: "Blood Pressure Monitor" },
    { value: DeviceTypeEnum.ECGMonitor, label: "ECG Monitor" },
    { value: DeviceTypeEnum.BedsideMonitor, label: "Bedside Monitor" },
];
