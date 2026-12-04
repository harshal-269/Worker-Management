package com.localworker.backend.model;
import jakarta.persistence.*;
@Entity
@Table(name="profile_images")
public class ProfileImage {
 @Id @Column(length=64) private String filename;
 @Lob @Column(nullable=false, columnDefinition="MEDIUMBLOB") private byte[] content;
 protected ProfileImage() {}
 public ProfileImage(String filename, byte[] content) { this.filename=filename; this.content=content; }
 public byte[] getContent() { return content; }
}
