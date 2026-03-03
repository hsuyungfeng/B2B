import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button } from 'antd';

// 簡單的測試元件
const TestButton = ({ onClick, children }: { onClick: () => void; children: React.ReactNode }) => {
  return (
    <Button type="primary" onClick={onClick}>
      {children}
    </Button>
  );
};

describe('Button Component', () => {
  it('renders with correct text', () => {
    render(<TestButton onClick={() => {}}>Click Me</TestButton>);
    
    const button = screen.getByRole('button', { name: /click me/i });
    expect(button).toBeInTheDocument();
    expect(button).toHaveTextContent('Click Me');
  });

  it('calls onClick handler when clicked', () => {
    const handleClick = vi.fn();
    
    render(<TestButton onClick={handleClick}>Click Me</TestButton>);
    
    const button = screen.getByRole('button', { name: /click me/i });
    fireEvent.click(button);
    
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('has primary type styling', () => {
    render(<TestButton onClick={() => {}}>Click Me</TestButton>);
    
    const button = screen.getByRole('button', { name: /click me/i });
    expect(button).toHaveClass('ant-btn-primary');
  });
});