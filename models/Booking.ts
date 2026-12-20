import mongoose, { Schema, models } from "mongoose";

const BookingSchema = new Schema(
  {
    bookingReference: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    flightNo: {
      type: String,
      required: true,
      trim: true,
    },

    flightId: {
      type: Schema.Types.ObjectId,
      ref: "Flight",
      required: false,
    },

    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },

    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    passengers: {
      type: Number,
      required: true,
      default: 1,
    },

    classType: {
      type: String,
      enum: ["Economy", "Premium Economy", "Business"],
      default: "Economy",
    },

    seatPreference: {
      type: String,
      enum: ["Window seat", "Aisle seat", "Middle seat", "Any available seat"],
      default: "Window seat",
    },

    specialRequest: {
      type: String,
      default: "",
      trim: true,
    },

    route: {
      type: String,
      required: true,
      trim: true,
    },

    departureDate: {
      type: String,
      required: true,
    },

    departureTime: {
      type: String,
      required: true,
    },

    totalAmount: {
      type: Number,
      required: true,
    },

    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Cancelled"],
      default: "Pending",
    },

    // Mock payment: no money moves. Online methods are recorded as Paid, in-person as Pay later.
    paymentMethod: {
      type: String,
      enum: ["Card", "GCash", "Maya", "Airport counter", "Jetour office"],
      default: "Airport counter",
    },

    paymentStatus: {
      type: String,
      enum: ["Paid", "Pay later"],
      default: "Pay later",
    },

    paidAt: {
      type: Date,
    },

    // Additive: fare tier, physical seat assignments, itemized breakdown, check-in & audit trail.
    fareTier: {
      type: String,
      enum: ["Lite", "Standard", "Flex"],
      default: "Lite",
    },

    selectedSeats: {
      type: [String],
      default: [],
    },

    fareBreakdown: {
      baseFare: { type: Number },
      taxesAndFees: { type: Number },
      bundleFee: { type: Number },
      seatFee: { type: Number },
      total: { type: Number },
    },

    checkedInAt: {
      type: Date,
    },

    boardingGroup: {
      type: String,
      trim: true,
    },

    boardingGate: {
      type: String,
      trim: true,
    },

    boardingTime: {
      type: String,
      trim: true,
    },

    boardingSequence: {
      type: String,
      trim: true,
    },

    auditLog: {
      type: [
        {
          event: { type: String, required: true },
          actor: { type: String, enum: ["passenger", "admin", "system"], default: "system" },
          detail: { type: String, required: true },
          at: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },

    // Additive: names of travellers other than the lead passenger.
    additionalPassengers: {
      type: [String],
      default: [],
    },

    idempotencyKey: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

BookingSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
BookingSchema.index({ email: 1, bookingReference: 1 });
BookingSchema.index({ flightId: 1 });

const Booking = models.Booking || mongoose.model("Booking", BookingSchema);

export default Booking;