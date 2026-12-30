package com.mediconnect.connection;

import com.mediconnect.common.Errors;
import com.mediconnect.doctor.DoctorProfileRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ConnectionService {
    private final ConnectionRepository connections;
    private final DoctorProfileRepository doctors;

    public ConnectionService(ConnectionRepository connections, DoctorProfileRepository doctors) {
        this.connections = connections;
        this.doctors = doctors;
    }

    @Transactional
    public Connection request(Long me, Long other) {
        if (me.equals(other)) {
            throw Errors.badRequest("You cannot connect with yourself");
        }
        if (!doctors.existsById(other)) {
            throw Errors.notFound("Doctor not found");
        }
        Connection existing = connections.between(me, other).orElse(null);
        if (existing == null) {
            return connections.save(new Connection(me, other));
        }
        if (existing.getStatus() != Connection.Status.REJECTED) {
            throw Errors.conflict("A request or connection already exists");
        }
        existing.request(me, other);
        return existing;
    }

    @Transactional
    public Connection answer(Long me, Long connectionId, boolean accept) {
        Connection connection = connections.findById(connectionId)
                .orElseThrow(() -> Errors.notFound("Request not found"));
        if (!connection.getReceiverId().equals(me)) {
            throw Errors.forbidden("Only the doctor who received the request can answer it");
        }
        if (connection.getStatus() != Connection.Status.PENDING) {
            throw Errors.conflict("This request was already answered");
        }
        connection.answer(accept);
        return connection;
    }

    public List<Connection> sent(Long me) {
        return connections.findByRequesterIdAndStatusOrderByIdDesc(me, Connection.Status.PENDING);
    }

    /** Removes a connection or cancels a request. Only the two doctors involved may do this. */
    @Transactional
    public void remove(Long me, Long connectionId) {
        Connection connection = connections.findById(connectionId)
                .orElseThrow(() -> Errors.notFound("Connection not found"));
        if (!connection.getRequesterId().equals(me) && !connection.getReceiverId().equals(me)) {
            throw Errors.forbidden("This is not your connection");
        }
        connections.delete(connection);
    }

    public List<Connection> accepted(Long me) {
        return connections.mine(me, Connection.Status.ACCEPTED);
    }

    public List<Connection> incoming(Long me) {
        return connections.findByReceiverIdAndStatusOrderByIdDesc(me, Connection.Status.PENDING);
    }
}
