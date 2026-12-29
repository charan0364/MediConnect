package com.mediconnect.doctor;

import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface DoctorProfileRepository extends JpaRepository<DoctorProfile, Long> {

    // An empty search word matches everything
    @Query("""
            select d from DoctorProfile d
            where lower(d.fullName) like lower(concat('%', :name, '%'))
              and lower(d.specialty) like lower(concat('%', :specialty, '%'))
              and lower(coalesce(d.location, '')) like lower(concat('%', :location, '%'))
            order by d.fullName, d.userId
            """)
    Slice<DoctorProfile> search(@Param("name") String name, @Param("specialty") String specialty,
                                @Param("location") String location, Pageable pageable);
}
