export type Vehicle = {
    id: string;
    name: string;
    mass: number;
    power: number;
    max: number;
    grip: number;
    color: string;
    length: number;
    width: number;
};
// Характеристики игровые, а не паспортные данные реальных машин.
export const VEHICLES: Vehicle[] = [
    { id: 'm4', name: 'Bavaria M4', mass: 1550, power: 10500, max: 290, grip: 2.1, color: '#287be8', length: 4.5, width: 1.9 },
    { id: 'cls', name: 'Stuttgart CLS', mass: 1850, power: 12500, max: 300, grip: 1.8, color: '#252938', length: 4.9, width: 1.95 },
    { id: 'gtr', name: 'Tokyo R35', mass: 1720, power: 13800, max: 315, grip: 2.35, color: '#b5bcc9', length: 4.6, width: 1.95 },
    { id: 'supra', name: 'Tokyo MK4', mass: 1420, power: 9800, max: 280, grip: 1.75, color: '#ff7332', length: 4.4, width: 1.8 },
    { id: 'gt3', name: 'Stuttgart GT3', mass: 1450, power: 12500, max: 320, grip: 2.55, color: '#e9e9e9', length: 4.5, width: 1.9 },
    { id: 'evo', name: 'Sant Agata EVO', mass: 1500, power: 14500, max: 335, grip: 2.3, color: '#ad5bff', length: 4.5, width: 2.0 }
];
export const vehicle = (id: string) => VEHICLES.find(v => v.id === id) ?? VEHICLES[0];
