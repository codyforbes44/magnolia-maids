/** Short, readable reference for a saved booking, shown to the customer and the team. */
export function bookingReference(id: string): string {
  return `AM-${id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8).toUpperCase()}`;
}

export const BOOKING_NEXT_STEPS = {
  emailSent: (email: string) => `A confirmation email is on its way to ${email}.`,
  emailFailed: "I couldn't send the confirmation email just now, so our team will send it when they confirm.",
  reminder: "You'll get a reminder closer to the date.",
  human: "A member of our team confirms your exact arrival window within one business hour (Mon–Fri 8–5 CST).",
} as const;

/** What Miya says when a booking is saved: reference, price and next steps, every time. */
export function bookingConfirmationMessage(input: {
  reference: string;
  price: number;
  service: string;
  date: string;
  window: string;
  email: string;
  emailSent: boolean;
}): { say: string; nextSteps: string[] } {
  const nextSteps = [
    input.emailSent ? BOOKING_NEXT_STEPS.emailSent(input.email) : BOOKING_NEXT_STEPS.emailFailed,
    BOOKING_NEXT_STEPS.reminder,
    BOOKING_NEXT_STEPS.human,
  ];
  const say = `You're booked for ${input.date}, ${input.window}. Your booking reference is ${input.reference}. The price for this ${input.service} is $${input.price} at the founding-member rate. Next steps: ${nextSteps.join(" ")}`;
  return { say, nextSteps };
}
