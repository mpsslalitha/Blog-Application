package com.application.blog.repository;

import com.application.blog.model.PostImage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PostImageRepository extends JpaRepository<PostImage, Long> {
    List<PostImage> findByPost_PostIdOrderByCreatedAtAsc(Long postId);

    List<PostImage> findByPost_PostIdOrderByDisplayOrderAscCreatedAtAsc(Long postId);

    Optional<PostImage> findByImageIdAndPost_PostId(Long imageId, Long postId);

    Optional<PostImage> findFirstByPost_PostIdAndCoverImageTrue(Long postId);

    @Query("""
            select p.postId, i
            from PostImage i
            join i.post p
            where p.postId in :postIds
            order by i.displayOrder asc, i.createdAt asc
            """)
    List<Object[]> findRowsByPostIds(@Param("postIds") Collection<Long> postIds);
}
