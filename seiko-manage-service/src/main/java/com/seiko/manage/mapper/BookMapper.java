package com.seiko.manage.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.seiko.manage.entity.Book;
import org.apache.ibatis.annotations.Mapper;

/**
 * 书籍 Mapper
 */
@Mapper
public interface BookMapper extends BaseMapper<Book> {
}
