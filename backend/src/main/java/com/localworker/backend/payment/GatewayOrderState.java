package com.localworker.backend.payment;

public enum GatewayOrderState {

    DRAFT,
    CREATED,
    AUTHORIZED,
    CAPTURED,
    FAILED,
    CANCELLED,
    SIMULATED_SUCCESS;

    public boolean canTransitionTo(
            GatewayOrderState next
    ) {

        if (next == null) {
            return false;
        }

        if (this == next) {
            return true;
        }

        return switch (this) {

            case DRAFT ->
                    next == CREATED ||
                            next == CANCELLED;

            case CREATED ->
                    next == AUTHORIZED ||
                            next == CAPTURED ||
                            next == FAILED ||
                            next == CANCELLED;

            case AUTHORIZED ->
                    next == CAPTURED ||
                            next == FAILED;

            case CAPTURED, FAILED,
                 CANCELLED, SIMULATED_SUCCESS -> false;
        };
    }
}