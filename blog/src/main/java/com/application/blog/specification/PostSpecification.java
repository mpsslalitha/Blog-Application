package com.application.blog.specification;

import com.application.blog.model.BlogPost;
import com.application.blog.model.PostStatus;
import org.springframework.data.jpa.domain.Specification;

public class PostSpecification {

    public static Specification<BlogPost> hasStatus(PostStatus status) {

        return (root, query, criteriaBuilder) ->
                criteriaBuilder.equal(root.get("status"), status);
    }

    public static Specification<BlogPost> titleContains(String title) {

        return (root, query, criteriaBuilder) -> {

            if (title == null || title.isBlank()) {
                return criteriaBuilder.conjunction();
            }

            return criteriaBuilder.like(
                    criteriaBuilder.lower(root.get("title")),
                    "%" + title.toLowerCase().trim() + "%"
            );
        };
    }
    public static Specification<BlogPost> hasCategory(Long categoryId) {

        return (root, query, criteriaBuilder) -> {

            if (categoryId == null) {
                return criteriaBuilder.conjunction();
            }

            return criteriaBuilder.equal(
                    root.get("category").get("categoryId"),
                    categoryId
            );
        };
    }
    public static Specification<BlogPost> hasTag(Long tagId) {

        return (root, query, criteriaBuilder) -> {

            if (tagId == null) {
                return criteriaBuilder.conjunction();
            }

            return criteriaBuilder.equal(
                    root.join("tags").get("tagId"),
                    tagId
            );
        };
    }
}