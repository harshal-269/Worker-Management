package com.localworker.backend.repository;

import com.localworker.backend.model.GatewayOrder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface GatewayOrderRepository
        extends JpaRepository<GatewayOrder, Long> {

    Optional<GatewayOrder> findByReference(String reference);

    Optional<GatewayOrder> findByProviderOrderId(
            String providerOrderId
    );

    List<GatewayOrder> findByBookingIdOrderByCreatedAtDesc(
            Long bookingId
    );

    Optional<GatewayOrder>
    findFirstByBookingIdAndModeAndStatusOrderByCreatedAtDesc(
            Long bookingId,
            String mode,
            String status
    );
}