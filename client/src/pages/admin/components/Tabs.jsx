import React, { useState } from 'react';

export const Tabs = ({ defaultValue, children }) => {
  const [value, setValue] = useState(defaultValue);

  const list = [];
  const content = [];

  // Split children into triggers/content using React.Children for safety
  React.Children.forEach(children, (child) => {
    if (child?.type === TabsList) list.push(child);
    if (child?.type === TabsContent) content.push(child);
  });

  return (
    <div>
      {list.map((child) =>
        React.Children.map(child.props.children, (trigger) =>
          React.cloneElement(trigger, { key: trigger.props.value, value: trigger.props.value, active: value, onClick: () => setValue(trigger.props.value) })
        )
      )}
      {content.map((child) =>
        React.cloneElement(child, { key: child.props.value, value: child.props.value, active: value })
      )}
    </div>
  );
};

export const TabsList = ({ children }) => (
  <div className="flex gap-2 mb-4 border-b border-slate-200 pb-2">{children}</div>
);

export const TabsTrigger = ({ children, value, active, onClick }) => {
  const isActive = active === value;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
        isActive ? 'bg-gradient-to-r from-primary to-accent text-white shadow-md shadow-primary/20' : 'text-slate-600 hover:bg-slate-100'
      }`}
    >
      {children}
    </button>
  );
};

export const TabsContent = ({ children, value, active }) => (active === value ? <div>{children}</div> : null);
