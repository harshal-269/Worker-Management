package com.localworker.backend.service;

import com.localworker.backend.model.Service;
import com.localworker.backend.repository.ServiceRepository;

import java.util.List;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import org.springframework.dao.DataIntegrityViolationException;

@org.springframework.stereotype.Service
public class ServiceService {

    private final ServiceRepository serviceRepository;
    @PersistenceContext
    private EntityManager entityManager;

    private void validate(Service service, Long id) {
        if (service.getName() == null || service.getDescription() == null ||
                service.getName().isBlank() || service.getDescription().isBlank() ||
                service.getName().trim().length() > 255 || service.getDescription().trim().length() > 255) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid service name or description");
        }
        service.setName(service.getName().trim());
        service.setDescription(service.getDescription().trim());
        if (serviceRepository.findAll().stream().anyMatch(s -> !s.getId().equals(id) &&
                s.getName() != null && s.getName().trim().equalsIgnoreCase(service.getName()))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Service name already exists");
        }
    }

    public ServiceService(ServiceRepository serviceRepository) {
        this.serviceRepository = serviceRepository;
    }

    public Service createService(Service service) {
        validate(service, null);
        service.setId(null);
        return serviceRepository.save(service);
    }

    public List<Service> getAllServices() {
        return serviceRepository.findAll();
    }

    public Service getServiceById(Long id) {
        return serviceRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Service not found"));
    }

    public Service updateService(Long id, Service updatedService) {

        Service existingService = serviceRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Service not found"));

        validate(updatedService, id);
        existingService.setName(updatedService.getName());
        existingService.setDescription(updatedService.getDescription());

        return serviceRepository.save(existingService);
    }

    @Transactional
    public void deleteService(Long id) {

        Service existingService = serviceRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Service not found"));

        for (String query : List.of(
                "select count(b) from Booking b where b.service.id = :id",
                "select count(o) from WorkerServiceOffering o where o.service.id = :id",
                "select count(w) from Worker w join w.services s where s.id = :id")) {
            if (entityManager.createQuery(query, Long.class).setParameter("id", id).getSingleResult() > 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Service is in use");
            }
        }
        try {
            serviceRepository.delete(existingService);
            serviceRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Service is in use", ex);
        }
    }
}