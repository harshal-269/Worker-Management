package com.localworker.backend.service;

import com.localworker.backend.model.GatewayOrder;
import com.localworker.backend.repository.GatewayOrderRepository;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;

/** Internal offline reservation. No network calls or checkout endpoint. */
@Service
public class OfflineOrderReservationService {
    private final ProviderOrderPreparationService preparation;
    private final GatewayOrderRepository orders;

    public OfflineOrderReservationService(ProviderOrderPreparationService preparation,
                                          GatewayOrderRepository orders) {
        this.preparation = preparation;
        this.orders = orders;
    }

    @Transactional
    public GatewayOrder reserve(Long bookingId, Authentication authentication) {
        // The preparation transaction joins this transaction, retaining the booking lock.
        var prepared = preparation.prepare(bookingId, authentication);
        GatewayOrder order = new GatewayOrder();
        order.bookingId = prepared.bookingId();
        order.reference = "offline_" + UUID.randomUUID().toString().replace("-", "");
        order.provider = "LOCAL_SANDBOX";
        order.mode = "SANDBOX";
        order.status = "CREATED";
        order.amount = prepared.amount();
        order.currency = prepared.currency();
        return orders.save(order);
    }
}
