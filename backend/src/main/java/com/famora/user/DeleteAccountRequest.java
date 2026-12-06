package com.famora.user;

import jakarta.validation.constraints.Size;

/**
 * Optional password confirmation when deleting an account. Accounts that have a local password must confirm
 * it; Google-only accounts have no password and authenticate via their active Bearer token.
 */
public record DeleteAccountRequest(@Size(max = 128) String password) {
}
