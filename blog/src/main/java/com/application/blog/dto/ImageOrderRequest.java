package com.application.blog.dto;

import java.util.List;

public record ImageOrderRequest(List<Long> imageIds) {
}
