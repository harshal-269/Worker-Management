package com.localworker.backend.service;

import com.localworker.backend.dto.WorkerResponseDTO;
import com.localworker.backend.dto.ServiceResponseDTO;
import com.localworker.backend.model.Service;
import com.localworker.backend.model.Worker;
import com.localworker.backend.repository.ServiceRepository;
import com.localworker.backend.repository.WorkerRepository;
import com.localworker.backend.repository.WorkerServiceOfferingRepository;
import com.localworker.backend.model.WorkerServiceOffering;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import com.localworker.backend.dto.WorkerProfileUpdateRequest;

@org.springframework.stereotype.Service
public class WorkerService {

    private final WorkerRepository workerRepository;
    private final ServiceRepository serviceRepository;
    private final WorkerServiceOfferingRepository offeringRepository;

    public WorkerService(
            WorkerRepository workerRepository,
            ServiceRepository serviceRepository,
            WorkerServiceOfferingRepository offeringRepository) {

        this.workerRepository = workerRepository;
        this.serviceRepository = serviceRepository;
        this.offeringRepository = offeringRepository;
    }

    public Worker createWorker(Worker worker) {
        worker.setApprovalStatus(com.localworker.backend.model.WorkerApprovalStatus.PENDING);
        return workerRepository.save(worker);
    }

    @Transactional(readOnly = true)
    public List<WorkerResponseDTO> getAllWorkers() {
        return workerRepository.findDiscoverable()
                .stream()
                .map(this::convertToDTO)
                .toList();
    }

    @Transactional(readOnly = true)
    public WorkerResponseDTO getWorkerById(Long id) {

        Worker worker = workerRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Worker not found"));

        if (!worker.isApproved()) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND, "Worker not available");
        return convertToDTO(worker);
    }

    @Transactional(readOnly = true)
    public WorkerResponseDTO getCurrentWorker(String email) {

        Worker worker = workerRepository.findByUser_Email(email)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Worker profile not found for logged-in user"));

        return convertToDTO(worker);
    }

    public Worker updateWorker(Long id, Worker updatedWorker) {

        Worker existingWorker = workerRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Worker not found"));

        existingWorker.setLocation(updatedWorker.getLocation());
        existingWorker.setExperience(updatedWorker.getExperience());
        existingWorker.setDescription(updatedWorker.getDescription());
        existingWorker.setAvailable(updatedWorker.isAvailable());
        existingWorker.setUser(updatedWorker.getUser());
        existingWorker.setServices(updatedWorker.getServices());

        return workerRepository.save(existingWorker);
    }

    @Transactional
    public WorkerResponseDTO updateCurrentWorkerAvailability(
            String email,
            boolean available) {

        Worker worker = workerRepository.findByUser_Email(email)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Worker profile not found for logged-in user"));

        worker.setAvailable(available);

        Worker savedWorker = workerRepository.save(worker);

        return convertToDTO(savedWorker);
    }

    public void deleteWorker(Long id) {

        Worker existingWorker = workerRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Worker not found"));

        workerRepository.delete(existingWorker);
    }

    public Worker addServicesToWorker(
            Long workerId,
            Set<Long> serviceIds) {

        Worker worker = workerRepository.findById(workerId)
                .orElseThrow(() ->
                        new RuntimeException("Worker not found"));

        Set<Service> services = new HashSet<>(
                serviceRepository.findAllById(serviceIds)
        );

        worker.setServices(services);

        return workerRepository.save(worker);
    }

    @Transactional(readOnly = true)
    public Set<Service> getCurrentWorkerServices(String email) {

        Worker worker = workerRepository.findByUser_Email(email)
                .orElseThrow(() ->
                        new RuntimeException("Worker profile not found"));

        return worker.getServices();
    }

    @Transactional
    public WorkerResponseDTO updateCurrentWorkerProfile(
            String email,
            WorkerProfileUpdateRequest request) {

        Worker worker = workerRepository.findByUser_Email(email)
                .orElseThrow(() ->
                        new RuntimeException(
                                "Worker profile not found for logged-in user"));

        // Update the worker's linked user name.
        worker.getUser().setName(request.name().trim());

        // Update professional information.
        worker.setLocation(request.location().trim());
        worker.setExperience(request.experience());
        worker.setDescription(request.description().trim());

        Worker savedWorker = workerRepository.save(worker);

        return convertToDTO(savedWorker);
    }

    @Transactional
    public Set<Service> addServiceToCurrentWorker(
            String email,
            Long serviceId) {

        Worker worker = workerRepository.findByUser_Email(email)
                .orElseThrow(() ->
                        new RuntimeException("Worker profile not found"));

        Service service = serviceRepository.findById(serviceId)
                .orElseThrow(() ->
                        new RuntimeException("Service not found"));

        worker.getServices().add(service);

        workerRepository.save(worker);

        return worker.getServices();
    }

    @Transactional
    public Set<Service> removeServiceFromCurrentWorker(
            String email,
            Long serviceId) {

        Worker worker = workerRepository.findByUser_Email(email)
                .orElseThrow(() ->
                        new RuntimeException("Worker profile not found"));

        Service service = serviceRepository.findById(serviceId)
                .orElseThrow(() ->
                        new RuntimeException("Service not found"));

        worker.getServices().remove(service);

        workerRepository.save(worker);

        return worker.getServices();
    }

    @Transactional(readOnly = true)
    public Page<WorkerResponseDTO> searchWorkersByName(
            String name,
            int page,
            int size,
            String sortBy,
            String direction) {

        validatePagination(page, size);

        Pageable pageable = createPageable(
                page, size, sortBy, direction);

        return workerRepository.searchByName(name, pageable)
                .map(this::convertToDTO);
    }

    @Transactional(readOnly = true)
    public Page<WorkerResponseDTO> filterWorkersByLocation(
            String location,
            int page,
            int size,
            String sortBy,
            String direction) {

        validatePagination(page, size);

        Pageable pageable = createPageable(
                page, size, sortBy, direction);

        return workerRepository.findByLocationContainingIgnoreCase(
                        location, pageable)
                .map(this::convertToDTO);
    }

    @Transactional(readOnly = true)
    public Page<WorkerResponseDTO> filterWorkersByExperience(
            int experience,
            int page,
            int size,
            String sortBy,
            String direction) {

        validatePagination(page, size);

        if (experience < 0) {
            throw new IllegalArgumentException(
                    "Experience cannot be negative");
        }

        Pageable pageable = createPageable(
                page, size, sortBy, direction);

        return workerRepository.findByExperienceGreaterThanEqual(
                        experience, pageable)
                .map(this::convertToDTO);
    }

    @Transactional(readOnly = true)
    public Page<WorkerResponseDTO> filterWorkersByAvailability(
            boolean available,
            int page,
            int size,
            String sortBy,
            String direction) {

        validatePagination(page, size);

        Pageable pageable = createPageable(
                page, size, sortBy, direction);

        return workerRepository.findByAvailable(
                        available, pageable)
                .map(this::convertToDTO);
    }

    @Transactional
    public Worker updateWorkerProfileImage(
            Long workerId,
            String filename) {

        Worker worker = workerRepository.findById(workerId)
                .orElseThrow(() ->
                        new RuntimeException("Worker not found"));

        worker.setProfileImage(filename);

        return workerRepository.save(worker);
    }

    private WorkerResponseDTO convertToDTO(Worker worker) {

        String name = null;

        if (worker.getUser() != null) {
            name = worker.getUser().getName();
        }

        String imageUrl = null;

        if (worker.getProfileImage() != null
                && !worker.getProfileImage().isBlank()) {

            imageUrl = "/api/images/" + worker.getProfileImage();
        }

        // Customer-facing services must come from the worker's active offerings.
        // The offerings table is the source of truth for services added through
        // the worker dashboard.
        List<ServiceResponseDTO> services = offeringRepository
                .findByWorker_IdAndActiveTrue(worker.getId())
                .stream()
                .map(offering -> {
                    var service = offering.getService();
                    var dto = new ServiceResponseDTO(service.getId(), service.getName(), service.getDescription());
                    dto.setPrice(offering.getPrice());
                    return dto;
                })
                .toList();

        return new WorkerResponseDTO(
                worker.getId(),
                name,
                worker.getLocation(),
                worker.getExperience(),
                worker.getDescription(),
                worker.isAvailable(),
                imageUrl,
                services
        );
    }

    private Pageable createPageable(
            int page,
            int size,
            String sortBy,
            String direction) {

        Set<String> allowedSortFields = Set.of(
                "id",
                "location",
                "experience",
                "available"
        );

        if (!allowedSortFields.contains(sortBy)) {
            throw new IllegalArgumentException(
                    "Invalid sort field. Allowed fields: id, location, experience, available");
        }

        Sort.Direction sortDirection;

        try {
            sortDirection = Sort.Direction.fromString(direction);
        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException(
                    "Invalid sort direction. Use ASC or DESC");
        }

        return PageRequest.of(
                page,
                size,
                Sort.by(sortDirection, sortBy)
        );
    }

    private void validatePagination(int page, int size) {

        if (page < 0) {
            throw new IllegalArgumentException(
                    "Page number cannot be negative");
        }

        if (size < 1 || size > 100) {
            throw new IllegalArgumentException(
                    "Page size must be between 1 and 100");
        }
    }

    @Transactional(readOnly = true)
    public Worker getWorkerEntityById(Long id) {

        return workerRepository.findById(id)
                .orElseThrow(() ->
                        new RuntimeException("Worker not found"));
    }
}