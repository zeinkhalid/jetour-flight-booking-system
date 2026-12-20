export type Flight = {
  _id: string;
  flightNo: string;
  airline: string;
  origin: string;
  destination: string;
  originCode: string;
  destinationCode: string;
  departureDate: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  classType: string;
  baggage: string;
  price: number;
  availableSeats: number;
  status: "Scheduled" | "Delayed" | "Cancelled" | "Completed";
  tag: string;
  /** Optional: absent on documents created before the additive migration. */
  stops?: number;
  /** Physical seat codes currently reserved on this flight (e.g. ["12A", "12B"]). */
  occupiedSeats?: string[];
  /** True for sample flights created by the demo seed script. */
  isDemo?: boolean;
};
