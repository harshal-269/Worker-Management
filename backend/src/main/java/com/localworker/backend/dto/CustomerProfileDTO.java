package com.localworker.backend.dto;

import com.localworker.backend.model.Role;

public class CustomerProfileDTO {

    private Long id;
    private String profileImage;
    public String getProfileImage() { return profileImage; }
    public void setProfileImage(String value) { profileImage = value; }
    private String name;
    private String email;
    private String phone;
    private Role role;

    public CustomerProfileDTO() {
    }

    public CustomerProfileDTO(Long id, String name, String email, String phone, Role role) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.role = role;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }
}
