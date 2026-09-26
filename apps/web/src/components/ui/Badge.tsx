import React from 'react';
import type { CanonStatus } from '../../lib/types';

interface BadgeProps {
  children: React.ReactNode;
  variant?: CanonStatus | 'neutral' | 'accent' | 'danger' | 'success' | 'warning';
  className?: string;
  size?: 'sm' | 'md';
  title?: string;
}

const CANON_STATUS_LABELS: Record<string, string> = {
  canon: '正典',
  pending: '待审',
  draft: '草稿',
  retconned: '废弃',
  archived: '已归档',
};

export function Badge({ children, variant = 'neutral', className = '', size = 'md', title }: BadgeProps) {
  let variantClass = 'badge-neutral';
  if (variant === 'canon') variantClass = 'badge-canon';
  else if (variant === 'pending' || variant === 'warning') variantClass = 'badge-pending';
  else if (variant === 'draft') variantClass = 'badge-draft';
  else if (variant === 'retconned' || variant === 'danger') variantClass = 'badge-retconned';
  else if (variant === 'archived') variantClass = 'badge-archived';
  else if (variant === 'success') variantClass = 'badge-canon';

  const sizeStyle = size === 'sm' ? { fontSize: '10px', padding: '0px 4px' } : {};

  // 如果内容为标准状态字符串，附加清晰中文含义
  let displayContent = children;
  if (typeof children === 'string' && CANON_STATUS_LABELS[children.toLowerCase()]) {
    displayContent = CANON_STATUS_LABELS[children.toLowerCase()];
  }

  return (
    <span className={`badge ${variantClass} ${className}`} style={sizeStyle} title={title}>
      {displayContent}
    </span>
  );
}
