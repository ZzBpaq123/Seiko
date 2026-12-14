package com.seiko.blog.vo;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * 标签统计VO
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
public class TagCountVO {
    private String tag;
    private Integer count;
    private Integer total;
}
