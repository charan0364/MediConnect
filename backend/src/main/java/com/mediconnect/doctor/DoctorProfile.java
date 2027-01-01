package com.mediconnect.doctor;

import jakarta.persistence.*;

@Entity
@Table(name = "doctor_profiles")
public class DoctorProfile {
    @Id
    private Long userId;
    private String fullName;
    private String specialty;
    private String location;
    private String workplace;
    private String education;
    private String experience;
    private String photo;
    private String banner;

    protected DoctorProfile() {}

    public DoctorProfile(Long userId, String fullName, String specialty) {
        this.userId = userId;
        this.fullName = fullName;
        this.specialty = specialty;
    }

    public void update(ProfileRequest r) {
        this.fullName = r.fullName().trim();
        this.specialty = r.specialty().trim();
        this.location = r.location();
        this.workplace = r.workplace();
        this.education = r.education();
        this.experience = r.experience();
    }

    public void changePhoto(String newPhoto) {
        this.photo = newPhoto;
    }

    public void changeBanner(String newBanner) {
        this.banner = newBanner;
    }

    public String getPhoto() { return photo; }
    public String getBanner() { return banner; }
    public Long getUserId() { return userId; }
    public String getFullName() { return fullName; }
    public String getSpecialty() { return specialty; }
    public String getLocation() { return location; }
    public String getWorkplace() { return workplace; }
    public String getEducation() { return education; }
    public String getExperience() { return experience; }
}
