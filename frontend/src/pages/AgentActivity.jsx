import React from 'react';
import { Users, Mail, ShieldAlert, Award } from 'lucide-react';

const AgentActivity = () => {
  // Static list representing seeded personnel
  const agents = [
    {
      id: 'agent1',
      name: 'Field Agent A',
      email: 'agent@fieldvisit.com',
      role: 'field_agent',
      territory: 'North Region',
      status: 'Active'
    },
    {
      id: 'admin1',
      name: 'Admin Coordinator',
      email: 'admin@fieldvisit.com',
      role: 'admin',
      territory: 'HQ Operations',
      status: 'Active'
    }
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      
      {/* Header */}
      <div>
        <h2 style={{ fontSize: '22px', fontFamily: 'var(--font-display)', fontWeight: 700 }}>
          User Directory & Roles Management
        </h2>
        <p style={{ fontSize: '14px', color: 'hsl(var(--muted-foreground))', marginTop: '2px' }}>
          Overview of registered system users, roles permissions, and geographic region assignments.
        </p>
      </div>

      {/* Directory Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>
        {agents.map((agent) => (
          <div key={agent.id} className="card card-hover" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              
              {/* Profile Initials Logo */}
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '50%',
                backgroundColor: agent.role === 'admin' ? 'hsl(var(--primary) / 0.1)' : 'hsl(var(--success) / 0.1)',
                color: agent.role === 'admin' ? 'hsl(var(--primary))' : 'hsl(var(--success))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700,
                fontSize: '16px'
              }}>
                {agent.name.charAt(0).toUpperCase()}
              </div>

              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 600 }}>{agent.name}</h3>
                <span className="badge badge-sync-true" style={{
                  fontSize: '10px',
                  marginTop: '4px',
                  backgroundColor: agent.role === 'admin' ? 'hsl(var(--primary) / 0.1)' : 'hsl(var(--success) / 0.1)',
                  color: agent.role === 'admin' ? 'hsl(var(--primary))' : 'hsl(var(--success))'
                }}>
                  {agent.role === 'admin' ? 'Administrator' : 'Field Agent'}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', borderTop: '1px solid hsl(var(--border))', paddingTop: '16px', fontSize: '13px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'hsl(var(--muted-foreground))' }}>
                <Mail size={14} />
                <span>{agent.email}</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'hsl(var(--muted-foreground))' }}>
                <Award size={14} />
                <span><strong>Assignment:</strong> {agent.territory}</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'hsl(var(--muted-foreground))' }}>
                <ShieldAlert size={14} />
                <span>
                  <strong>Permissions:</strong> {agent.role === 'admin' ? 'Full Read/Write, Sync Telemetry' : 'Record Visits, Upload Notes & Images, Sync Offline'}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AgentActivity;
