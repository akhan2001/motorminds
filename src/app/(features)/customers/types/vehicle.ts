// Customer vehicle types

export interface CustomerVehicle {
    id: string
    customer_id: string
    year: number | null // Allow null for staging vehicles
    make: string | null // Allow null for staging vehicles
    model: string | null // Allow null for staging vehicles
    vin?: string | null
    license_plate?: string | null
    engine_type?: string | null
    color?: string | null
    mileage?: number | null
    created_at: string
}

export interface VehicleOption {
    id: string
    displayName: string // "2015 Honda Civic (ABC123)"
    year?: number // Optional for staging vehicles
    make?: string // Optional for staging vehicles
    model?: string // Optional for staging vehicles
    licensePlate?: string
    color?: string
    vin?: string
}

export interface VehicleDropdownProps {
    customerId: string
    selectedVehicleId: string
    onVehicleSelect: (vehicleId: string, vehicleData?: VehicleOption) => void
    placeholder?: string
    disabled?: boolean
    className?: string
    isLoading?: boolean
    refreshTrigger?: number // Add this to force refresh when a new vehicle is created
}

export interface VehicleFormData {
    year: string
    make: string
    model: string
    vin?: string
    licensePlate?: string
    engineType?: string
    color?: string
    mileage?: string
}

// Common vehicle makes for dropdowns
export const VEHICLE_MAKES = [
    "Acura",
    "Alfa Romeo",
    "Aston Martin",
    "Audi",
    "Bentley",
    "BMW",
    "Bugatti",
    "Buick",
    "BYD",
    "Cadillac",
    "Chevrolet",
    "Chrysler",
    "Citroën",
    "Dacia",
    "Daewoo",
    "Daihatsu",
    "Dodge",
    "Ferrari",
    "Fiat",
    "Fisker",
    "Ford",
    "Genesis",
    "GMC",
    "Honda",
    "Hummer",
    "Hyundai",
    "INEOS",
    "Infiniti",
    "Isuzu",
    "Jaguar",
    "Jeep",
    "Karma",
    "Kia",
    "Koenigsegg",
    "Lamborghini",
    "Lancia",
    "Land Rover",
    "Lexus",
    "Lincoln",
    "Lotus",
    "Lucid",
    "Maserati",
    "Maybach",
    "Mazda",
    "McLaren",
    "Mercedes-Benz",
    "Mercury",
    "Mini",
    "Mitsubishi",
    "Nissan",
    "Pagani",
    "Peugeot",
    "Plymouth",
    "Polestar",
    "Pontiac",
    "Porsche",
    "Ram",
    "Renault",
    "Rivian",
    "Rolls-Royce",
    "Saab",
    "Saturn",
    "Scion",
    "Scout",
    "Seat",
    "Skoda",
    "Smart",
    "Subaru",
    "Suzuki",
    "Tesla",
    "Toyota",
    "Vauxhall",
    "VinFast",
    "Volkswagen",
    "Volvo"
]

// Vehicle types for better categorization
export type VehicleType = 'sedan' | 'suv' | 'truck' | 'hatchback' | 'coupe' | 'convertible' | 'wagon' | 'van' | 'motorcycle' | 'other'

export const VEHICLE_TYPES: { value: VehicleType; label: string }[] = [
    { value: 'sedan', label: 'Sedan' },
    { value: 'suv', label: 'SUV' },
    { value: 'truck', label: 'Truck' },
    { value: 'hatchback', label: 'Hatchback' },
    { value: 'coupe', label: 'Coupe' },
    { value: 'convertible', label: 'Convertible' },
    { value: 'wagon', label: 'Wagon' },
    { value: 'van', label: 'Van' },
    { value: 'motorcycle', label: 'Motorcycle' },
    { value: 'other', label: 'Other' },
]

export interface WalkInVehicleInfo {
    year: number
    make: string
    model: string
    license_plate: string
    color?: string
    vin?: string
    mileage?: number
}