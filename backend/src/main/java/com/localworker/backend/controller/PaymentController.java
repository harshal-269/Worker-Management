package com.localworker.backend.controller;
import com.localworker.backend.service.PaymentService;
import com.localworker.backend.model.Payment;
import com.localworker.backend.model.PaymentAttempt;
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import java.util.*;
@RestController @RequestMapping("/api/payments")
public class PaymentController {
 private final PaymentService service;
 public PaymentController(PaymentService service){this.service=service;}
 @GetMapping public List<Payment> history(Authentication a){return service.history(a);}
 @GetMapping("/{id}") public Map<String,Object> get(@PathVariable Long id,Authentication a){return service.get(id,a);}
 @GetMapping("/{id}/attempts") public List<PaymentAttempt> attempts(@PathVariable Long id,Authentication a){return service.previous(id,a);}
 @GetMapping("/{id}/gateway") public Map<String,Object> gateway(@PathVariable Long id,Authentication a){return service.gatewayStatus(id,a);}
 @PostMapping("/{id}") public Payment change(@PathVariable Long id,@RequestBody PaymentService.Action action,Authentication a){return service.change(id,action,a);}
}
