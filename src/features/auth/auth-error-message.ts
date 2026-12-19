import { ApiError } from "@/lib/api"

// Turns whatever login() or register() threw into text for the form.
export function authErrorMessage(error: unknown) {
  // fetch itself failed, so there was no answer at all.
  if (!(error instanceof ApiError)) return "Could not reach the server. Please try again."

  switch (error.status) {
    case 400:
      return error.message // the server says which field is wrong
    case 401:
      return "Email or password is wrong."
    case 409:
      return "An account with this email already exists."
    default:
      return "Something went wrong. Please try again."
  }
}
