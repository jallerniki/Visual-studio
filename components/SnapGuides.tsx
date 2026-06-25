/** @jsx React.createElement */
/** @jsxFrag React.Fragment */
import React from 'react';

export const SnapGuides = ({ lines }: { lines: { x?: number, y?: number, type: 'vertical' | 'horizontal' }[] }) => {
    return (
        <React.Fragment>
            {lines.map((line, i) => (
                <div
                    key={i}
                    className="absolute bg-red-500 pointer-events-none z-50"
                    style={{
                        left: line.type === 'vertical' ? line.x : 0,
                        top: line.type === 'horizontal' ? line.y : 0,
                        width: line.type === 'vertical' ? '1px' : '100%',
                        height: line.type === 'horizontal' ? '1px' : '100%',
                    }}
                />
            ))}
        </React.Fragment>
    )
}
