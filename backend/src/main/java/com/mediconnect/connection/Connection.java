package com.mediconnect.connection;

import jakarta.persistence.*;

@Entity
@Table(name = "connections")
public class Connection {
    public enum Status { PENDING, ACCEPTED, REJECTED }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private Long requesterId;
    private Long receiverId;
    @Enumerated(EnumType.STRING)
    private Status status;

    protected Connection() {}

    public Connection(Long requesterId, Long receiverId) {
        request(requesterId, receiverId);
    }

    public void request(Long from, Long to) {
        this.requesterId = from;
        this.receiverId = to;
        this.status = Status.PENDING;
    }

    public void answer(boolean accept) {
        this.status = accept ? Status.ACCEPTED : Status.REJECTED;
    }

    public Long getId() { return id; }
    public Long getRequesterId() { return requesterId; }
    public Long getReceiverId() { return receiverId; }
    public Status getStatus() { return status; }
}
