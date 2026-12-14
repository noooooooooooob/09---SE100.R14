package com.nhom09.backend.modules.manager.shared;

import org.springframework.data.domain.Page;

import java.util.List;

/**
 * Kiểu phân trang dùng chung cho các màn hình quản lý (UC17–UC24).
 * Không trả thẳng Page<T> vì cấu trúc JSON của PageImpl không ổn định giữa các phiên bản Spring.
 */
public record PageResponse<T>(
        List<T> content,
        int page,
        int size,
        long totalElements,
        int totalPages
) {
    public static <T> PageResponse<T> from(Page<T> page) {
        return new PageResponse<>(
                page.getContent(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getTotalPages()
        );
    }
}
