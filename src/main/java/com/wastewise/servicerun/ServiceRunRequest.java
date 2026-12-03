package com.wastewise.servicerun;

import java.time.LocalDate;

public record ServiceRunRequest(
    LocalDate serviceDate
) {
}