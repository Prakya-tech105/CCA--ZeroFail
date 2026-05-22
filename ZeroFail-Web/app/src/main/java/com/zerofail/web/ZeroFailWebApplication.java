package com.zerofail.web;

import com.zerofail.web.config.ZeroFailProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@EnableConfigurationProperties(ZeroFailProperties.class)
public class ZeroFailWebApplication {

    public static void main(String[] args) {
        SpringApplication.run(ZeroFailWebApplication.class, args);
    }
}
