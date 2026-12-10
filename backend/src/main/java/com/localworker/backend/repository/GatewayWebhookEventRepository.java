package com.localworker.backend.repository;

import com.localworker.backend.model.GatewayWebhookEvent;
import org.springframework.data.jpa.repository.JpaRepository;

public interface GatewayWebhookEventRepository
        extends JpaRepository<GatewayWebhookEvent, String> {
}