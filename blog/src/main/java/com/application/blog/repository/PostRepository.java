package com.application.blog.repository;

import com.application.blog.model.BlogPost;
import com.application.blog.model.PostStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PostRepository extends JpaRepository<BlogPost, Long>, JpaSpecificationExecutor<BlogPost> {
    List<BlogPost> findByStatusOrderByPublishedAtDesc(PostStatus status);
    List<BlogPost> findByTitleContainingIgnoreCaseAndStatusOrderByPublishedAtDesc(
            String title, PostStatus status
    );
    List<BlogPost> findByCategory_CategoryIdAndStatusOrderByPublishedAtDesc(Long categoryId, PostStatus status);
    List<BlogPost> findByAuthor_UserIdOrderByCreatedAtDesc(Long authorId);
    List<BlogPost> findByTags_TagIdAndStatusOrderByPublishedAtDesc(Long tagId, PostStatus status);
    Page<BlogPost> findByStatus(PostStatus status, Pageable pageable);
}
