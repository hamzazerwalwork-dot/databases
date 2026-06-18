exports.seed = async (knex) => {

  // Truncate tables in dependency order (children first) using CASCADE
  await knex('project_users').truncate();
  await knex('tasks').truncate();
  await knex.raw('TRUNCATE TABLE projects RESTART IDENTITY CASCADE');
  await knex.raw('TRUNCATE TABLE users RESTART IDENTITY CASCADE');

};
