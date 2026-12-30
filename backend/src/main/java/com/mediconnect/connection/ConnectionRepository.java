package com.mediconnect.connection;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ConnectionRepository extends JpaRepository<Connection, Long> {

    @Query("""
            select c from Connection c
            where (c.requesterId = :a and c.receiverId = :b)
               or (c.requesterId = :b and c.receiverId = :a)
            """)
    Optional<Connection> between(@Param("a") Long a, @Param("b") Long b);

    @Query("""
            select c from Connection c
            where c.status = :status and (c.requesterId = :me or c.receiverId = :me)
            order by c.id desc
            """)
    List<Connection> mine(@Param("me") Long me, @Param("status") Connection.Status status);

    List<Connection> findByRequesterIdAndStatusOrderByIdDesc(Long requesterId, Connection.Status status);

    List<Connection> findByReceiverIdAndStatusOrderByIdDesc(Long receiverId, Connection.Status status);
}
