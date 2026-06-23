package com.zerofail.web.service;

import com.zerofail.web.config.ZeroFailProperties;
import com.zerofail.web.model.SubmitRequest;
import com.zerofail.web.model.FailoverEvent;
import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

public class ZeroFailStateServiceTest {

    @Test
    public void submitRequest_triggersFailoverEvent_inMemory() throws Exception {
        ZeroFailProperties props = new ZeroFailProperties();
        props.setProjectName("ZeroFail Test");
        props.setInstanceName("Test-1");
        props.setRegionName("Region-A");
        props.setHealthStatus("Healthy");
        props.setSimulatedLoad(0);
        props.setLogLimit(10);
        props.setFailoverLogLimit(10);
        // set a very low threshold to force failover
        props.setFailoverThreshold(1);

        Path tmp = Files.createTempFile("failover-test", ".log");
        props.setFailoverLogPath(tmp.toAbsolutePath().toString());

        ZeroFailStateService svc = new ZeroFailStateService(props);

        SubmitRequest req = new SubmitRequest();
        req.setRequestId("REQ-TEST-1");
        req.setUserName("tester");
        req.setRequestType("Data-Processing");
        req.setPriority("High");
        req.setLoadSize(1000);

        // should not throw and should append an in-memory failover event
        svc.submitRequest(req);

        List<FailoverEvent> events = svc.recentFailoverEvents();
        assertNotNull(events);
        assertFalse(events.isEmpty(), "Failover events should contain at least one entry");

        FailoverEvent first = events.get(0);
        assertNotNull(first.getState());
        assertTrue(first.getState().toUpperCase().contains("FAILOVER") || first.getMessage().toUpperCase().contains("FAILOVER"),
                "Expected failover-related state or message, got: " + first.getState() + " / " + first.getMessage());
    }
}
