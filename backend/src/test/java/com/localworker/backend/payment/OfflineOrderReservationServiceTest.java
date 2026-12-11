package com.localworker.backend.payment;

import com.localworker.backend.model.GatewayOrder;
import com.localworker.backend.repository.GatewayOrderRepository;
import com.localworker.backend.service.OfflineOrderReservationService;
import com.localworker.backend.service.ProviderOrderPreparationService;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.Authentication;
import java.math.BigDecimal;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.any;

class OfflineOrderReservationServiceTest {
    private final ProviderOrderPreparationService preparation = mock(ProviderOrderPreparationService.class);
    private final GatewayOrderRepository orders = mock(GatewayOrderRepository.class);
    private final Authentication auth = mock(Authentication.class);
    private final OfflineOrderReservationService service = new OfflineOrderReservationService(preparation, orders);

    @Test void persistsPreparedAmountAndOfflineMode() {
        when(preparation.prepare(1L, auth)).thenReturn(new ProviderOrderPreparationService.PreparedOrder(1L, new BigDecimal("125.50"), 12550L, "INR"));
        when(orders.save(any(GatewayOrder.class))).thenAnswer(inv -> inv.getArgument(0));
        GatewayOrder order = service.reserve(1L, auth);
        assertEquals(1L, order.bookingId);
        assertEquals(new BigDecimal("125.50"), order.amount);
        assertEquals("INR", order.currency);
        assertEquals("SANDBOX", order.mode);
        assertEquals("LOCAL_SANDBOX", order.provider);
        assertEquals("CREATED", order.status);
        assertNull(order.providerOrderId);
        assertEquals(40, order.reference.length());
        verify(orders).save(order);
    }

    @Test void rejectedPreparationDoesNotPersist() {
        when(preparation.prepare(1L, auth)).thenThrow(new IllegalStateException("Rejected"));
        assertThrows(IllegalStateException.class, () -> service.reserve(1L, auth));
        verifyNoInteractions(orders);
    }
}
